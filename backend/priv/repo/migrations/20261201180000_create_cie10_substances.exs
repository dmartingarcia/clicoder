defmodule App.Repo.Migrations.CreateCie10Substances do
  use Ecto.Migration

  def up do
    create table(:cie10_substances, primary_key: false) do
      add :id, :binary_id, primary_key: true
      add :name, :text, null: false
      add :codes, {:array, :string}, null: false, default: []
      add :notes, :text

      timestamps(type: :utc_datetime)
    end

    create unique_index(:cie10_substances, [:name])

    execute """
    CREATE INDEX cie10_substances_name_trgm_idx
    ON cie10_substances
    USING gin (translate(lower(name), 'áéíóúü', 'aeiouu') gin_trgm_ops)
    """

    execute "DELETE FROM cie10_codes WHERE type = 'chemical'"
  end

  def down do
    drop table(:cie10_substances)
  end
end
