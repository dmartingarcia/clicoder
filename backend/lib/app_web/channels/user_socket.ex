defmodule AppWeb.UserSocket do
  use Phoenix.Socket

  channel "conversation:*", AppWeb.ConversationChannel

  @impl true
  def connect(%{"token" => token}, socket, _connect_info) do
    case AppWeb.SessionToken.verify(token) do
      {:ok, user_id, _started_at} -> {:ok, assign(socket, :user_id, user_id)}
      :error -> :error
    end
  end

  def connect(_params, _socket, _connect_info), do: :error

  @impl true
  def id(socket), do: "user_socket:#{socket.assigns.user_id}"
end
