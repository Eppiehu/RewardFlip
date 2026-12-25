# RewardFlip

**Same mean reward. Every advantage flipped.**

Compare two reward functions on the same GRPO completions before spending GPU hours on another run.

![The mean stays at 0.5 but all four completions change advantage sign](examples/preview.png)

## Try it in 30 seconds

Try the [live demo](https://eppiehu.github.io/RewardFlip/) or open `index.html` locally. No server, model, package installation or uploads. The four built-in examples are synthetic. Start with **Fraction parser**, then try **Format bonus**: the correct answer still gets exactly one point, but its group-relative advantage becomes negative.

## Bring your own rewards

Score **the same completions in the same order** with your old and new reward functions. Export one JSON object per complete generation group to a `.jsonl` file and click **Open JSONL**. The file stays on your machine. The demo file is [examples/demo.jsonl](examples/demo.jsonl).

```python
import json


def write_group(file, prompt, completions, before, after, reference=None):
    # before and after are final scalar rewards, including any reward weights.
    record = dict(prompt=prompt, completions=list(completions), reference=reference,
                  before=list(map(float, before)), after=list(map(float, after)))
    print(json.dumps(record, ensure_ascii=False, allow_nan=False), file=file)


with open('rewards.jsonl', 'w', encoding='utf-8') as f:
    write_group(f, 'What is 6 × 7?', ['42', '<answer>41</answer>', '<answer>36</answer>'],
                [1, 0, 0], [1, 1.5, 1.5], reference='42')
```

## Reading the report

For each side, RewardFlip computes `(r - group_mean) / (sample_std + 1e-4)` separately, using JavaScript numbers and at least two completions per group.

- **Flipped**: strictly positive to strictly negative, or the reverse. Zero is not a sign flip.
- **Lost signal**: all rewards became equal in a previously non-constant group. This can be desirable, for example when every answer is correct.
- **New signal**: previously equal rewards now distinguish completions.

This is a counterfactual check on fixed samples. It does not execute your reward code, infer ground truth, simulate PPO clipping or KL penalties, or reproduce every trainer's normalization, masking or floating-point behavior. Do not combine unrelated prompts or compare independent samples from different runs. The browser demo accepts files up to 10 MiB.

## Tests

Run `node --test tests/core.test.js` with Node.js 22. No third-party dependencies.

## License

[Apache-2.0](LICENSE) · Copyright 2026 Adrian Wang
