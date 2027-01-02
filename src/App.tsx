import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { Modal } from "@/components/Modal";
import { Analytics } from "@vercel/analytics/react";
import { HomePage } from "@/pages/Home";
import { Toaster } from "@/components/ui/sonner";
import { LineSyncPage } from "@/pages/LineSync";
import { WordSyncPage } from "@/pages/WordSync";
import { BatchPage } from "@/pages/Batch";
import { SingAlongPage } from "@/pages/SingAlong";
import { NotFoundPage } from "@/pages/NotFound";

const router = createBrowserRouter([
  { path: "/", element: <HomePage /> },
  { path: "/menu", element: <HomePage /> },
  { path: "/line", element: <LineSyncPage /> },
  { path: "/word", element: <WordSyncPage /> },
  { path: "/batch", element: <BatchPage /> },
  { path: "/sing", element: <SingAlongPage /> },
  { path: "/*", element: <NotFoundPage /> },
]);

function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Modal />
      <Toaster />
      <Analytics />
    </>
  );
}

export default App;
