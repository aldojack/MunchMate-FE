import { Link } from "react-router";

const NotFound = () => (
  <main className="mx-auto max-w-md px-4 py-12 text-center">
    <h1 className="text-3xl font-semibold">Page not found</h1>
    <Link to="/" className="mt-4 inline-block text-primary underline">
      Go to the home page
    </Link>
  </main>
);

export default NotFound;
