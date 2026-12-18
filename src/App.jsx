import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import Layout from './course/pages/Layout';
import Home from './course/pages/Home';
import ModulePage from './course/pages/ModulePage';
import LessonPage from './course/pages/LessonPage';
import Glossary from './course/pages/Glossary';
import NotFound from './course/pages/NotFound';
import { lessonById } from './course/registry';
import { legacyRoutes } from './course/labNotes';

// Old links looked like #/TotalStation1 (the component's file name) or
// #/<metadata id>. Send them to the matching lesson.
function Legacy() {
  const { slug } = useParams();
  const id = legacyRoutes[slug] || (lessonById[slug] ? slug : null);
  return id ? <Navigate to={`/lesson/${id}`} replace /> : <NotFound />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="module/:moduleId" element={<ModulePage />} />
        <Route path="lesson/:lessonId" element={<LessonPage />} />
        <Route path="glossary" element={<Glossary />} />
        <Route path=":slug" element={<Legacy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
