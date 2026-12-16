defmodule App.ApplicationTest do
  use ExUnit.Case, async: false

  test "config_change/3 avisa al endpoint y devuelve :ok" do
    assert App.Application.config_change([], [], []) == :ok
  end

  test "el árbol de supervisión tiene en marcha los servicios de ajustes" do
    for modulo <- [App.AIEngineSettings, App.SummarizerSettings, App.Repo] do
      assert is_pid(Process.whereis(modulo)), "#{inspect(modulo)} no está en marcha"
    end
  end
end
