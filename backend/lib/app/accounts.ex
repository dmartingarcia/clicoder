defmodule App.Accounts do
  alias App.Repo
  alias App.Accounts.{User, Emails}

  def register_user(attrs) do
    changeset =
      %User{}
      |> User.registration_changeset(attrs)
      |> Ecto.Changeset.put_change(:confirmation_sent_at, now())

    case Repo.insert(changeset) do
      {:ok, user} ->
        Task.start(fn -> Emails.send_confirmation(user) end)
        {:ok, user}

      {:error, changeset} ->
        {:error, changeset}
    end
  end

  def confirm_user(token) do
    case Repo.get_by(User, confirmation_token: token) do
      nil ->
        {:error, :invalid_token}

      user ->
        user
        |> User.confirm_changeset()
        |> Repo.update()
    end
  end

  @doc """
  Reenvia el correo de activacion a una cuenta sin confirmar. Maximo uno cada 5 minutos por
  cuenta: dentro de la ventana devuelve {:error, :too_soon}. Con cuenta inexistente o ya
  confirmada devuelve :ok sin enviar nada.
  """
  def resend_confirmation(email) when is_binary(email) do
    case get_user_by_email(email) do
      %User{confirmed_at: nil, confirmation_token: token} = user when is_binary(token) ->
        if resend_allowed?(user) do
          {:ok, user} =
            user |> Ecto.Changeset.change(confirmation_sent_at: now()) |> Repo.update()

          Task.start(fn -> Emails.send_confirmation(user) end)
          :ok
        else
          {:error, :too_soon}
        end

      _ ->
        :ok
    end
  end

  def resend_confirmation(_), do: :ok

  @resend_cooldown_seconds 300

  defp resend_allowed?(%User{confirmation_sent_at: nil}), do: true

  defp resend_allowed?(%User{confirmation_sent_at: sent_at}),
    do: DateTime.diff(DateTime.utc_now(), sent_at) >= @resend_cooldown_seconds

  defp reset_allowed?(%User{reset_sent_at: nil}), do: true

  defp reset_allowed?(%User{reset_sent_at: sent_at}),
    do: DateTime.diff(DateTime.utc_now(), sent_at) >= @resend_cooldown_seconds

  defp now, do: DateTime.utc_now() |> DateTime.truncate(:second)

  @reset_ttl_seconds 3600

  @doc """
  Genera un token de reset y envia el correo. Maximo uno cada 5 minutos por cuenta
  ({:error, :too_soon} dentro de la ventana). Con email inexistente devuelve :ok sin enviar.
  """
  def request_password_reset(email) when is_binary(email) do
    case get_user_by_email(email) do
      nil ->
        :ok

      user ->
        # Mismo limite que el reenvio de activacion: sin esto, desde muchas IPs se podria
        # llenar el buzon de una victima con correos nuestros.
        if reset_allowed?(user) do
          token = :crypto.strong_rand_bytes(32) |> Base.url_encode64(padding: false)

          {:ok, user} = user |> User.reset_request_changeset(hash_token(token)) |> Repo.update()
          Task.start(fn -> Emails.send_password_reset(user, token) end)
          :ok
        else
          {:error, :too_soon}
        end
    end
  end

  def request_password_reset(_), do: :ok

  def reset_password(token, password) when is_binary(token) do
    user = Repo.get_by(User, reset_token_hash: hash_token(token))

    cond do
      is_nil(user) ->
        {:error, :invalid_token}

      DateTime.diff(DateTime.utc_now(), user.reset_sent_at) > @reset_ttl_seconds ->
        {:error, :invalid_token}

      true ->
        user |> User.reset_password_changeset(%{"password" => password}) |> Repo.update()
    end
  end

  def reset_password(_, _), do: {:error, :invalid_token}

  defp hash_token(token), do: :crypto.hash(:sha256, token) |> Base.encode16(case: :lower)

  def get_user_by_email(email) do
    Repo.get_by(User, email: email)
  end

  def get_user(id), do: Repo.get(User, id)

  # Idiomas que la interfaz sabe servir; se rechaza otro al entrar en vez de degradar en silencio
  # (interfaz y correos en un idioma que nadie eligio).
  @idiomas_admitidos ~w(es en fr it de)

  @doc "Idiomas admitidos por la interfaz."
  def idiomas_admitidos, do: @idiomas_admitidos

  def update_locale(_user_id, locale) when locale not in @idiomas_admitidos do
    {:error, :unsupported_locale}
  end

  def update_locale(user_id, locale) do
    case get_user(user_id) do
      nil ->
        {:error, :not_found}

      user ->
        user
        |> Ecto.Changeset.change(locale: locale)
        |> Repo.update()
    end
  end

  def authenticate(email, password) do
    user = get_user_by_email(email)

    cond do
      is_nil(user) ->
        Bcrypt.no_user_verify()
        {:error, :invalid_credentials}

      is_nil(user.confirmed_at) ->
        {:error, :email_not_confirmed}

      Bcrypt.verify_pass(password, user.password_hash) ->
        {:ok, user}

      true ->
        {:error, :invalid_credentials}
    end
  end
end
