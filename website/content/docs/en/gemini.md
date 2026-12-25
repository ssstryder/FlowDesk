# Gemini

Optional help for files the local engine can’t place. Off until you turn it on.

## What it’s for

Every file is classified on your Mac first. Gemini is only asked about those the local engine isn’t confident about, and only if you’ve turned it on. It picks from your existing categories: it never supplies a path and never moves anything.

The integration has been tested against a simulated service. Validation with real requests is still on the [roadmap](/roadmap).

## Turn it on

1. Create a key in Google AI Studio.
2. In FlowDesk, open **Artificial intelligence** and save the key. It’s kept in the macOS Keychain.
3. Test the connection. No files are sent in this test.
4. Turn Gemini on and choose a privacy level. It starts at level 1.

## Privacy levels

| Level | What can be sent |
| --- | --- |
| 0 | Nothing |
| 1 | Name, size, date and some metadata |
| 2 | The same, plus a text excerpt with recognized emails and phone numbers hidden |
| 3 | Full text or image, with explicit authorization |

The folder path is never sent. If a password, key, IBAN or card number is detected, the text isn’t sent. That detection is automatic and **can miss things**.

## Limits and cost

You can cap requests per minute, day and month. Answers are cached and reused while your rules, categories, model and privacy level stay the same.

Google offers free tiers, subject to availability, quotas and conditions that can change. If billing is active on your key’s project, Google may charge for requests. FlowDesk can’t guarantee there will be no cost.

## Google’s terms

On the free tier, Google may use the content to improve its products, and people may read it. Different conditions apply in the EEA, Switzerland and the UK. Read Google’s terms before turning it on.

## Without internet

If Gemini can’t be reached, or a limit is hit, the local engine carries on by itself.
