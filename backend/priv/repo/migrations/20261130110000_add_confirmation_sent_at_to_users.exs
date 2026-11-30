defmodule App.Repo.Migrations.AddConfirmationSentAtToUsers do
  use Ecto.Migration

  def change do
    alter table(:users) do
      # Ultimo envio del correo de activacion: base del limite de 1 reenvio cada 5 minutos.
      add :confirmation_sent_at, :utc_datetime
    end
  end
end
