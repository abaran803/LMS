import ChangePasswordForm from '@components/ChangePasswordForm.jsx';

// Personal details come in module B (user), part 1, as a card above the password one.
const ProfilePage = () => (
  <div className="max-w-4xl space-y-6">
    <div className="space-y-1">
      <h1 className="text-2xl font-semibold">Profile</h1>
      <p className="text-muted-foreground">Your details and password.</p>
    </div>

    <ChangePasswordForm />
  </div>
);

export default ProfilePage;
