import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { Dashboard } from './pages/Dashboard';
import { Fund } from './pages/Fund';
import { Contributors } from './pages/Contributors';
import { Owner } from './pages/Owner';
import { ContractInfo } from './pages/ContractInfo';
import { Deploy } from './pages/Deploy';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Landing />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="fund" element={<Fund />} />
          <Route path="contributors" element={<Contributors />} />
          <Route path="owner" element={<Owner />} />
          <Route path="contract" element={<ContractInfo />} />
          <Route path="deploy" element={<Deploy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
