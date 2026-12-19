import { redirect } from 'next/navigation';

// The old Learn more address opens How it works; while that page is hidden it opens the home page.
export default function LearnPage() {
  redirect('/'); // How it works hidden: was permanentRedirect('/how-it-works')
}
