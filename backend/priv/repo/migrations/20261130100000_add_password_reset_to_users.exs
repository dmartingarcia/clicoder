defmodule App.Repo.Migrations.AddPasswordResetToUsers do
  use Ecto.Migration

  def change do
    alter table(:users) do
      # Se guarda el hash SHA-256 del token, no el token: una fuga de la tabla no permite resetear cuentas.
      add :reset_token_hash, :string
      add :reset_sent_at, :utc_datetime
    end

    create index(:users, [:reset_token_hash])
  end
end
