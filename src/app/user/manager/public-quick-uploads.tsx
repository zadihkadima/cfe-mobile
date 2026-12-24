import { RouteGuard } from "@/core/components/RouteGuard";
import { PublicQuickUploadReviewScreen } from "@/modules/public-quick-upload/screens/PublicQuickUploadReviewScreen";

export default function ManagerPublicQuickUploadsPage() {
  return (
    <RouteGuard allowedRoles={["manager", "admin"]}>
      <PublicQuickUploadReviewScreen />
    </RouteGuard>
  );
}
