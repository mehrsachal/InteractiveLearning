import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, ListTree } from 'lucide-react';
import { course } from '../syllabus';
import { GithubMark } from '../LessonIcon';

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const nav = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'}`;
  return (
    <div className="min-h-screen bg-paper text-stone-800 flex flex-col">
      <header className="sticky top-0 z-50 bg-paper/85 backdrop-blur border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <ContourMark className="w-7 h-7" />
            <span className="font-display text-[17px] font-semibold text-stone-900 tracking-tight">{course.title}</span>
          </Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={nav}>
              <span className="hidden sm:inline">Syllabus</span>
              <ListTree className="w-4 h-4 sm:hidden" />
            </NavLink>
            <NavLink to="/glossary" className={nav}>
              <span className="hidden sm:inline">Glossary</span>
              <BookOpen className="w-4 h-4 sm:hidden" />
            </NavLink>
            <a
              href="https://github.com/mehrsachal/InteractiveLearning"
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60"
              title="Source on GitHub"
            >
              <GithubMark className="w-4 h-4" />
            </a>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-stone-200 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-sm text-stone-500 flex flex-col sm:flex-row gap-2 justify-between">
          <span>
            {course.title} by{' '}
            <a className="underline decoration-stone-300 hover:text-stone-800" href="https://github.com/mehrsachal" target="_blank" rel="noreferrer">
              Mehr Sachal
            </a>
            . The Sarwan Valley is fictional.
          </span>
          <span>Free to use for teaching and learning.</span>
        </div>
      </footer>
    </div>
  );
}

// Small logo: three nested contour rings.
export function ContourMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#134e4a" />
      <path d="M6 20c2-7 7-12 12-12s8 4 8 8-3 9-10 9-11-1-10-5z" fill="none" stroke="#5eead4" strokeWidth="1.6" />
      <path d="M10 19c1-4 4-7 8-7s5 2 5 5-2 5-7 5-7-1-6-3z" fill="none" stroke="#99f6e4" strokeWidth="1.6" />
      <circle cx="17" cy="17" r="2.2" fill="#fbbf24" />
    </svg>
  );
}
