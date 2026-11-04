# RetailSense Data Fields

The consolidated repository defines eight logical JSON dataset types. Four
are directly ML-oriented: queue prediction, stock depletion prediction, shelf
observation/evaluation, and shrinkage-risk evaluation.

Use `product_id`, `zone_id`, and `timestamp` as the principal join keys.
Prefer JSONL for large training datasets (one JSON record per line).

Never include raw video, faces, customer names, phone numbers, email addresses,
biometric identifiers or government IDs in the training JSON.
