import { HashRouter, Route, Routes } from 'react-router'
import { TabBar } from './components/TabBar'
import { ClosetScreen } from './screens/ClosetScreen'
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
          <Route path="/log" element={<Placeholder title="Log outfit" />} />
          <Route path="/log/:outfitId" element={<Placeholder title="Edit outfit" />} />
          <Route path="/history" element={<Placeholder title="History" />} />
          <Route path="/settings" element={<Placeholder title="Settings" />} />
        </Routes>
      </main>
      <TabBar />
    </HashRouter>
  )
}
