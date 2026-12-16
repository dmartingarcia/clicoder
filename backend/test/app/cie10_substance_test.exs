defmodule App.Cie10SubstanceTest do
  use App.DataCase, async: true

  alias App.Cie10Substance

  describe "changeset/2" do
    test "es válido con nombre, códigos y notas" do
      cs =
        Cie10Substance.changeset(%Cie10Substance{}, %{
          name: "morfina",
          codes: ["T40.2X1"],
          notes: "opioide"
        })

      assert cs.valid?
      assert Ecto.Changeset.get_field(cs, :codes) == ["T40.2X1"]
    end

    test "el nombre es obligatorio" do
      cs = Cie10Substance.changeset(%Cie10Substance{}, %{codes: ["T40.2X1"]})

      refute cs.valid?
      assert %{name: ["can't be blank"]} = errors_on(cs)
    end

    test "los códigos son una lista vacía por defecto" do
      cs = Cie10Substance.changeset(%Cie10Substance{}, %{name: "morfina"})

      assert Ecto.Changeset.get_field(cs, :codes) == []
    end

    test "no admite dos sustancias con el mismo nombre" do
      {:ok, _} =
        %Cie10Substance{} |> Cie10Substance.changeset(%{name: "morfina"}) |> Repo.insert()

      assert {:error, cs} =
               %Cie10Substance{} |> Cie10Substance.changeset(%{name: "morfina"}) |> Repo.insert()

      assert %{name: ["has already been taken"]} = errors_on(cs)
    end
  end
end
