import { fireEvent, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";

import { renderScreen } from "@/test-utils/renderScreen";

import { ClientProfile } from "./ClientProfile";

jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(() => Promise.resolve(true)),
}));

const setStringAsync = Clipboard.setStringAsync as jest.MockedFunction<
  typeof Clipboard.setStringAsync
>;

const client = {
  id: "client-1",
  first_name: "Ada",
  last_name: "Lovelace",
  email: "ada@example.test",
  role: "client" as const,
  is_active: false,
  invited: true,
  tax_id: "TAX-SECRET",
  social_security_number: "SSN-SECRET",
  date_of_birth: "1815-12-10",
  client_code: "CFE-0001",
  reason_for_consultation: "Tax filing question",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

beforeEach(() => {
  setStringAsync.mockClear();
});

describe("ClientProfile actions", () => {
  it("copies only the client email address", async () => {
    const view = await renderScreen(<ClientProfile client={client} />);
    const copy = view.getByLabelText("Copy client email");

    await fireEvent.press(copy);

    await waitFor(() => {
      expect(setStringAsync).toHaveBeenCalledTimes(1);
    });

    const copied = setStringAsync.mock.calls[0][0];
    expect(copied).toBe("ada@example.test");
  });

  it("offers activation email only for invited clients and invokes the action", async () => {
    const sendActivationEmail = jest.fn().mockResolvedValue(undefined);
    const view = await renderScreen(
      <ClientProfile
        client={client}
        onSendActivationEmail={sendActivationEmail}
      />,
    );

    await fireEvent.press(view.getByLabelText("Send activation email"));
    await waitFor(() => expect(sendActivationEmail).toHaveBeenCalledTimes(1));

    await view.rerender(
      <ClientProfile
        client={{ ...client, invited: false }}
        onSendActivationEmail={sendActivationEmail}
      />,
    );
    expect(view.queryByLabelText("Send activation email")).toBeNull();
  });
});
