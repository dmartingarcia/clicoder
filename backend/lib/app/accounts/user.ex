defmodule App.Accounts.User do
  use Ecto.Schema
  import Ecto.Changeset

  @primary_key {:id, :binary_id, autogenerate: true}

  schema "users" do
    field :first_name, :string
    field :last_name, :string
    field :username, :string
    field :email, :string
    field :password_hash, :string
    field :password, :string, virtual: true
    field :locale, :string, default: "es"
    field :confirmation_token, :string
    field :confirmed_at, :utc_datetime
    field :confirmation_sent_at, :utc_datetime
    field :reset_token_hash, :string
    field :reset_sent_at, :utc_datetime
    field :is_admin, :boolean, default: false

    timestamps(type: :utc_datetime)
  end

  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:first_name, :last_name, :username, :email, :password, :locale])
    |> validate_required([:first_name, :last_name, :username, :email, :password])
    |> validate_format(:email, ~r/^[^\s]+@[^\s]+$/, message: "auth.error_email_invalid")
    |> validate_format(:username, ~r/^[a-zA-Z0-9_]+$/, message: "auth.error_username_format")
    |> validate_length(:username, min: 3, message: "auth.error_username_short")
    |> validate_password_rules()
    |> validate_length(:password, max: 72, count: :bytes, message: "auth.error_password_long")
    |> unique_constraint(:email, message: "auth.error_email_taken")
    |> unique_constraint(:username, message: "auth.error_username_taken")
    |> hash_password()
    |> put_change(
      :confirmation_token,
      :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)
    )
  end

  def seed_changeset(user, attrs) do
    user
    |> cast(attrs, [:first_name, :last_name, :username, :email, :password])
    |> validate_required([:first_name, :last_name, :username, :email, :password])
    |> unique_constraint(:email)
    |> unique_constraint(:username)
    |> hash_password()
  end

  def confirm_changeset(user) do
    change(user,
      confirmed_at: DateTime.utc_now() |> DateTime.truncate(:second),
      confirmation_token: nil
    )
  end

  def reset_request_changeset(user, token_hash) do
    change(user,
      reset_token_hash: token_hash,
      reset_sent_at: DateTime.utc_now() |> DateTime.truncate(:second)
    )
  end

  @doc """
  Aplica la nueva contraseña y consume el token. Si la cuenta seguia sin confirmar, el reset
  la confirma: haber recibido el correo y abierto el enlace prueba el control del email, igual que
  el correo de activacion.
  """
  def reset_password_changeset(user, attrs) do
    user
    |> cast(attrs, [:password])
    |> validate_required([:password])
    |> validate_password_rules()
    |> validate_length(:password, max: 72, count: :bytes, message: "auth.error_password_long")
    |> hash_password()
    |> put_change(:reset_token_hash, nil)
    |> put_change(:reset_sent_at, nil)
    |> maybe_confirm(user)
  end

  defp maybe_confirm(changeset, %{confirmed_at: nil}) do
    changeset
    |> put_change(:confirmed_at, DateTime.utc_now() |> DateTime.truncate(:second))
    |> put_change(:confirmation_token, nil)
  end

  defp maybe_confirm(changeset, _user), do: changeset

  defp validate_password_rules(changeset) do
    changeset
    |> validate_length(:password, min: 6, message: "auth.error_password_short")
    |> validate_format(:password, ~r/\p{Lu}/u, message: "auth.error_password_upper")
    |> validate_format(:password, ~r/[^\p{L}\p{N}\s]/u, message: "auth.error_password_symbol")
  end

  defp hash_password(%{valid?: false} = changeset), do: changeset

  defp hash_password(changeset) do
    password = get_change(changeset, :password)
    put_change(changeset, :password_hash, Bcrypt.hash_pwd_salt(password))
  end
end
