defmodule App.SummarizerSettingsRecargaTest do
  use App.DataCase, async: false

  alias App.SummarizerSettings

  setup do
    original = Agent.get(SummarizerSettings, & &1)
    on_exit(fn -> Agent.update(SummarizerSettings, fn _ -> original end) end)
    :ok
  end

  defp caducar_cache do
    Agent.update(
      SummarizerSettings,
      &Map.put(&1, :cached_at, System.monotonic_time(:second) - 1_000)
    )
  end

  test "con el caché caducado recarga modelo, modo y prompts desde la base de datos" do
    {:ok, _} =
      App.Settings.save(%{
        summarizer_model: "phi4",
        summarizer_mode: "paraphrase",
        prompt_summary: "S",
        prompt_paraphrase: "P",
        user_prompt_summary: "US {text}",
        user_prompt_paraphrase: "UP {text}"
      })

    caducar_cache()
    estado = SummarizerSettings.get()

    assert estado.model == "phi4"
    assert estado.mode == "paraphrase"
    assert estado.prompt_summary == "S"
    assert estado.prompt_paraphrase == "P"
    assert estado.user_prompt_summary == "US {text}"
    assert estado.user_prompt_paraphrase == "UP {text}"
  end

  test "si la fila no trae prompts se conservan los del estado actual" do
    Agent.update(SummarizerSettings, &Map.put(&1, :prompt_summary, "actual"))
    {:ok, _} = App.Settings.save(%{summarizer_model: "qwen", summarizer_mode: "summary"})

    caducar_cache()
    estado = SummarizerSettings.get()

    assert estado.model == "qwen"
    assert estado.prompt_summary == "actual"
  end

  test "sin fila en la base de datos se conserva el estado" do
    Agent.update(SummarizerSettings, &Map.put(&1, :model, "gemma3"))

    caducar_cache()

    assert SummarizerSettings.get().model == "gemma3"
  end
end
