defmodule AppWeb.SessionToken do
  @moduledoc """
  Token de sesión: vale 1 hora y se puede renovar mientras la sesión
  (contada desde el login) no pase de 24 horas.
  """

  @salt "user auth"
  @token_max_age 3_600
  @session_max_age 86_400

  def sign(user_id, started_at \\ now()) do
    Phoenix.Token.sign(AppWeb.Endpoint, @salt, %{"u" => user_id, "s" => started_at})
  end

  def verify(token) do
    case Phoenix.Token.verify(AppWeb.Endpoint, @salt, token, max_age: @token_max_age) do
      {:ok, %{"u" => user_id, "s" => started_at}} -> {:ok, user_id, started_at}
      {:ok, user_id} when is_binary(user_id) -> {:ok, user_id, now()}
      _ -> :error
    end
  end

  def renewable?(started_at), do: now() - started_at < @session_max_age

  defp now, do: System.system_time(:second)
end
