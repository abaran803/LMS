import CreateBookDialog from '@components/CreateBookDialog.jsx';

// The book list comes in module C part 2.
const AdminBooksPage = () => {
  return (
    <div className="max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 basis-72 space-y-1">
          <h1 className="text-2xl font-semibold">Manage books</h1>
          <p className="text-muted-foreground">Add, edit and remove books in the catalogue.</p>
        </div>
        <CreateBookDialog />
      </div>
    </div>
  );
};

export default AdminBooksPage;
