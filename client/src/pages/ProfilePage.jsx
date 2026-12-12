import ChangePasswordForm from '@components/ChangePasswordForm.jsx';
import ProfileDetailsForm from '@components/ProfileDetailsForm.jsx';

const ProfilePage = () => (
  <div className="max-w-4xl space-y-6">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p className="text-muted-foreground">Your details and password.</p>
    </div>

    <ProfileDetailsForm />
    <ChangePasswordForm />
  </div>
);

export default ProfilePage;
