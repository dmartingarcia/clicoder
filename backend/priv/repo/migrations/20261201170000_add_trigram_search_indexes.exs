defmodule App.Repo.Migrations.AddTrigramSearchIndexes do
  use Ecto.Migration

  def up do
    execute "CREATE EXTENSION IF NOT EXISTS pg_trgm"

    execute """
    CREATE INDEX cie10_codes_description_trgm_idx
    ON cie10_codes
    USING gin (translate(lower(description), 'áéíóúü', 'aeiouu') gin_trgm_ops)
    """

    execute "CREATE INDEX cie10_codes_code_trgm_idx ON cie10_codes USING gin (code gin_trgm_ops)"
  end

  def down do
    execute "DROP INDEX IF EXISTS cie10_codes_code_trgm_idx"
    execute "DROP INDEX IF EXISTS cie10_codes_description_trgm_idx"
  end
end
