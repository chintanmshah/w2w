import { HashRouter, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'
import { ClosetScreen } from './screens/ClosetScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { LogScreen } from './screens/LogScreen'
import { ItemDetailScreen } from './screens/ItemDetailScreen'
import { ItemFormScreen } from './screens/ItemFormScreen'

function Placeholder({ title }: { title: string }) {
  return <h1>{title}</h1>
}

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <Routes>
          <Route path="/" element={<ClosetScreen />} />
          <Route path="/items/new" element={<ItemFormScreen />} />
          <Route path="/items/:id" element={<ItemDetailScreen />} />
          <Route path="/items/:id/edit" element={<ItemFormScreen key="edit" />} />
          <Route path="/log" element={<LogScreen />} />
          <Route path="/log/:outfitId" element={<LogScreen key="edit" />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/settings" element={<Placeholder title="Settings" />} />
        </Routes>
      </main>
      <TabBar />
    </HashRouter>
  )
}
