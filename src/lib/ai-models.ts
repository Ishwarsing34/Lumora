/** Providers and models the agent has been built for. Prices: USD per 1M tokens. */
export type AiModel = {
  id: string;
  label: string;
  hint: string;
  inputPrice: number;
  outputPrice: number;
};

export type AiProvider = {
  id: string;
  label: string;
  needsKey: boolean;
  keyPlaceholder: string;
  keyUrl: string;
  models: AiModel[];
};

export const PRACTICE_PROVIDER: AiProvider = {
  id: "practice",
  label: "Practice (no key)",
  needsKey: false,
  keyPlaceholder: "",
  keyUrl: "",
  models: [
    {
      id: "scripted",
      label: "Scripted run",
      hint: "Uses the real tools, but follows a fixed script. Not AI.",
      inputPrice: 0,
      outputPrice: 0,
    },
  ],
};

export const AI_PROVIDERS: AiProvider[] = [
  {
    id: "anthropic",
    label: "Claude",
    needsKey: true,
    keyPlaceholder: "sk-ant-…",
    keyUrl: "https://platform.claude.com/settings/keys",
    models: [
      {
        id: "claude-opus-5-6",
        label: "Claude Opus 5.6",
        hint: "Most thorough",
        inputPrice: 4,
        outputPrice: 20,
      },
      {
        id: "claude-haiku-5-5",
        label: "Claude Haiku 5.5",
        hint: "Fast and cheap",
        inputPrice: 0.1,
        outputPrice: 0.5,
      },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    needsKey: true,
    keyPlaceholder: "sk-…",
    keyUrl: "https://platform.openai.com/api-keys",
    models: [
      {
        id: "gpt-6.2-sol",
        label: "GPT-6.2 Sol",
        hint: "Balanced",
        inputPrice: 2,
        outputPrice: 10,
      },
      {
        id: "gpt-6-luna",
        label: "GPT-6 Luna",
        hint: "Fast and cheap",
        inputPrice: 0.1,
        outputPrice: 0.5,
      },
    ],
  },
];

export function findModel(providerId: string, modelId: string) {
  const provider = [...AI_PROVIDERS, PRACTICE_PROVIDER].find(
    (p) => p.id === providerId,
  );
  const model = provider?.models.find((m) => m.id === modelId);
  return provider && model ? { provider, model } : null;
}

export const costOf = (m: AiModel, input: number, output: number) =>
  (input * m.inputPrice + output * m.outputPrice) / 1_000_000;
