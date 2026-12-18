import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center">
      <p className="font-display text-6xl font-semibold text-stone-300">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold text-stone-900">This page is off the map</h1>
      <p className="mt-2 text-stone-600">The lesson may have moved when the course was reorganised.</p>
      <Link to="/" className="mt-6 inline-block bg-teal-700 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-teal-800">
        Back to the syllabus
      </Link>
    </div>
  );
}
