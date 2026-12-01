defmodule App.Cie10Substance do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}

  schema "cie10_substances" do
    field :name, :string
    field :codes, {:array, :string}, default: []
    field :notes, :string

    timestamps(type: :utc_datetime)
  end

  def changeset(struct, attrs) do
    struct
    |> cast(attrs, [:name, :codes, :notes])
    |> validate_required([:name])
    |> unique_constraint(:name)
  end
end
