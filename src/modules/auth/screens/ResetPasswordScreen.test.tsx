import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { resetPasswordRequest } from "@/core/api/auth";
import { renderScreen } from "@/test-utils/renderScreen";
import { ResetPasswordScreen } from "./ResetPasswordScreen";

const mockSearchParams: { token?: string } = {};

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => mockSearchParams,
}));

jest.mock("@/core/api/auth", () => ({
  resetPasswordRequest: jest.fn(),
}));

const mockResetPasswordRequest = resetPasswordRequest as jest.MockedFunction<
  typeof resetPasswordRequest
>;

describe("ResetPasswordScreen", () => {
  beforeEach(() => {
    mockSearchParams.token = "reset-token-from-link";
    mockResetPasswordRequest.mockReset();
  });

  it("uses the incoming token when submitting a password reset", async () => {
    mockResetPasswordRequest.mockRejectedValue(new Error("expired"));

    await renderScreen(<ResetPasswordScreen />);

    expect(screen.getByLabelText("Reset code").props.value).toBe(
      "reset-token-from-link",
    );

    await fireEvent.changeText(
      screen.getByLabelText("New password"),
      "new-password",
    );
    await fireEvent.press(screen.getAllByText("Reset password")[1]);

    await waitFor(() => {
      expect(mockResetPasswordRequest).toHaveBeenCalledWith(
        "reset-token-from-link",
        "new-password",
      );
    });
    expect(
      await screen.findByText("Invalid token or request failed."),
    ).toBeTruthy();
  });
});
