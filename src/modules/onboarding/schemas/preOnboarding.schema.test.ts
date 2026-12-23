import {
  preOnboardingSchema,
  type PreOnboardingFormData,
} from "./preOnboarding.schema";

const validApplication: PreOnboardingFormData = {
  first_name: "Ava",
  last_name: "Applicant",
  password: "StrongPassword123",
  confirmPassword: "StrongPassword123",
  date_of_birth: "",
  client_code: "",
  reason_for_consultation: "",
};

describe("preOnboardingSchema", () => {
  it("requires a name and a matching sufficiently strong password", () => {
    expect(preOnboardingSchema.safeParse(validApplication).success).toBe(true);
    expect(
      preOnboardingSchema.safeParse({
        ...validApplication,
        first_name: " ",
        confirmPassword: "DifferentPassword123",
      }).success,
    ).toBe(false);
  });

  it("allows optional general information to remain blank", () => {
    expect(
      preOnboardingSchema.safeParse({
        ...validApplication,
        date_of_birth: "",
        client_code: "",
        reason_for_consultation: "",
      }).success,
    ).toBe(true);
  });
});
