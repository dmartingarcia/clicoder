defmodule AppWeb.Plugs.RequireAuth do
  @moduledoc "Verifies the Bearer token from the Authorization header."

  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    with ["Bearer " <> token] <- get_req_header(conn, "authorization"),
         {:ok, user_id, started_at} <- AppWeb.SessionToken.verify(token) do
      # Solo el id llega a Sentry: correo e IP se filtran aparte y el id basta para localizar la cuenta.
      if Code.ensure_loaded?(Sentry.Context) do
        Sentry.Context.set_user_context(%{id: user_id})
      end

      conn
      |> assign(:current_user_id, user_id)
      |> assign(:session_started_at, started_at)
    else
      _ ->
        conn
        |> send_resp(401, ~s({"error":"Unauthorized"}))
        |> halt()
    end
  end
end
