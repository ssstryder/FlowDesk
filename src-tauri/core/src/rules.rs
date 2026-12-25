//! Avaliação de regras personalizadas. Ordem determinística: prioridade, data de criação, identificador.
use crate::domain::{Action, Condition, Rule, RuleInput};
use crate::errors::{Result, err};
use crate::filesystem::names;
use regex::Regex;
use std::collections::BTreeMap;

/// Factos conhecidos sobre um ficheiro no momento da avaliação.
#[derive(Debug, Default, Clone)]
pub struct Facts {
    pub name: String,
    pub path: String,
    pub mime: Option<String>,
    pub size: u64,
    pub created: Option<chrono::DateTime<chrono::Utc>>,
    pub modified: Option<chrono::DateTime<chrono::Utc>>,
    pub category: Option<String>,
    pub confidence: Option<f64>,
    pub metadata: BTreeMap<String, String>,
}

enum Node {
    Leaf { field: String, op: String, value: String, re: Option<Regex> },
    Group { all: bool, nodes: Vec<Node> },
}
pub struct Compiled {
    pub rule: Rule,
    root: Node,
}

const FIELDS: &[&str] = &["extension", "name", "mime", "category", "subcategory", "size", "createdAt", "modifiedAt", "ageDays", "path", "metadata", "confidence"];
const OPS: &[&str] = &["equals", "notEquals", "contains", "startsWith", "endsWith", "matches", "gt", "lt"];

fn compile(c: &Condition, depth: usize) -> Result<Node> {
    if depth > 5 {
        return err("invalid_input", "grupos demasiado aninhados");
    }
    match c {
        Condition::Group { match_mode, conditions } => {
            if conditions.is_empty() {
                return err("invalid_input", "grupo vazio");
            }
            Ok(Node::Group { all: match_mode == "all", nodes: conditions.iter().map(|c| compile(c, depth + 1)).collect::<Result<_>>()? })
        }
        Condition::Condition { field, op, value } => {
            let v = value.trim();
            if !FIELDS.contains(&field.as_str()) || !OPS.contains(&op.as_str()) || v.is_empty() || v.len() > 1000 {
                return err("invalid_input", format!("condição inválida: {field} {op}"));
            }
            if ["size", "ageDays", "confidence"].contains(&field.as_str()) && v.parse::<f64>().is_err() {
                return err("invalid_input", format!("{field} exige um número"));
            }
            if ["createdAt", "modifiedAt"].contains(&field.as_str()) && date(v).is_none() {
                return err("invalid_input", format!("{field} exige uma data AAAA-MM-DD"));
            }
            let re = if op == "matches" { Some(crate::safety::compile_regex(v)?) } else { None };
            let value = if field == "extension" { v.trim_start_matches('.') } else { v };
            Ok(Node::Leaf { field: field.clone(), op: op.clone(), value: value.to_string(), re })
        }
    }
}
fn date(v: &str) -> Option<chrono::NaiveDate> {
    chrono::NaiveDate::parse_from_str(v.get(..10)?, "%Y-%m-%d").ok()
}

pub fn validate(r: &RuleInput) -> Result<()> {
    if r.name.trim().is_empty() || r.name.len() > 200 || r.conditions.is_empty() || r.actions.is_empty() {
        return err("invalid_input", "a regra precisa de nome, condições e ações");
    }
    for a in &r.actions {
        match a {
            Action::MoveToFolder { subfolder, .. } => {
                for s in subfolder.split('/').filter(|s| !s.is_empty()) {
                    names::validate_component(s)?;
                }
            }
            Action::GroupByDate { by } if by != "year" && by != "month" => return err("invalid_input", by),
            _ => {}
        }
    }
    for c in &r.conditions {
        compile(c, 0)?;
    }
    Ok(())
}

pub fn compile_all(mut rules: Vec<Rule>, location: &str) -> Result<Vec<Compiled>> {
    rules.retain(|r| r.enabled && (r.location_ids.is_empty() || r.location_ids.iter().any(|l| l == location)));
    sort(&mut rules);
    rules.into_iter().map(compile_one).collect()
}
pub fn compile_one(rule: Rule) -> Result<Compiled> {
    let nodes = rule.conditions.iter().map(|c| compile(c, 0)).collect::<Result<_>>()?;
    Ok(Compiled { root: Node::Group { all: rule.match_mode == "all", nodes }, rule })
}
pub fn sort(rules: &mut [Rule]) {
    rules.sort_by(|a, b| a.priority.cmp(&b.priority).then_with(|| a.created_at.cmp(&b.created_at)).then_with(|| a.id.cmp(&b.id)));
}

fn cmp_num(a: f64, op: &str, b: f64) -> bool {
    match op {
        "gt" => a > b,
        "lt" => a < b,
        "equals" => (a - b).abs() < f64::EPSILON,
        "notEquals" => (a - b).abs() >= f64::EPSILON,
        _ => false,
    }
}
fn cmp_text(a: &str, op: &str, b: &str, re: Option<&Regex>) -> bool {
    if op == "matches" {
        return re.is_some_and(|r| r.is_match(a));
    }
    let (a, b) = (names::fold(a), names::fold(b));
    match op {
        "equals" => a == b,
        "notEquals" => a != b,
        "contains" => a.contains(&b),
        "startsWith" => a.starts_with(&b),
        "endsWith" => a.ends_with(&b),
        _ => false,
    }
}

fn eval(n: &Node, f: &Facts, now: chrono::DateTime<chrono::Utc>) -> bool {
    match n {
        Node::Group { all: true, nodes } => nodes.iter().all(|n| eval(n, f, now)),
        Node::Group { all: false, nodes } => nodes.iter().any(|n| eval(n, f, now)),
        Node::Leaf { field, op, value, re } => {
            let text = |s: &str| cmp_text(s, op, value, re.as_ref());
            let num = |x: f64| value.parse().is_ok_and(|v| cmp_num(x, op, v));
            let day = |t: Option<chrono::DateTime<chrono::Utc>>| {
                let (Some(t), Some(v)) = (t, date(value)) else { return false };
                let d = t.with_timezone(&chrono::Local).date_naive();
                match op.as_str() {
                    "gt" => d > v,
                    "lt" => d < v,
                    "equals" => d == v,
                    "notEquals" => d != v,
                    _ => false,
                }
            };
            match field.as_str() {
                "extension" => text(&names::extension(&f.name)),
                // "termina em" compara o nome sem extensão, exceto quando o valor inclui um ponto.
                "name" if op == "endsWith" && !value.contains('.') => text(names::split_ext(&f.name).0),
                "name" => text(&f.name),
                "path" => text(&f.path),
                "mime" => f.mime.as_deref().is_some_and(text),
                "category" => f.category.as_deref().is_some_and(|c| text(c) || (op == "equals" && c.starts_with(&format!("{value}.")))),
                "subcategory" => f.category.as_deref().is_some_and(text),
                "size" => num(f.size as f64),
                "ageDays" => f.modified.is_some_and(|m| num((now - m).num_days() as f64)),
                "createdAt" => day(f.created),
                "modifiedAt" => day(f.modified),
                "confidence" => f.confidence.is_some_and(num),
                "metadata" => f.metadata.values().any(|v| text(v)),
                _ => false,
            }
        }
    }
}

impl Compiled {
    pub fn matches(&self, f: &Facts) -> bool {
        eval(&self.root, f, chrono::Utc::now())
    }
    pub fn needs_content(&self) -> bool {
        fn walk(n: &Node) -> bool {
            match n {
                Node::Leaf { field, .. } => field == "metadata",
                Node::Group { nodes, .. } => nodes.iter().any(walk),
            }
        }
        walk(&self.root)
    }
}

/// Regras que protegem ou ignoram prevalecem sobre as de organização, seja qual for a prioridade.
pub fn is_protective(r: &Rule) -> bool {
    r.actions.iter().any(|a| matches!(a, Action::Protect | Action::Ignore))
}
