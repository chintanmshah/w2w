import { HashRouter, Route, Routes, useParams } from 'react-router'
import { InstallBanner } from './components/InstallBanner'
import { TabBar } from './components/TabBar'
import { UpdateBanner } from './components/UpdateBanner'
import { ClosetScreen } from './screens/ClosetScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { LogScreen } from './screens/LogScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ItemDetailScreen } from './screens/ItemDetailScreen'
import { ItemFormScreen } from './screens/ItemFormScreen'
import { BulkAddScreen } from './screens/BulkAddScreen'
import { ReviewScreen } from './screens/ReviewScreen'

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <InstallBanner />
        <Routes>
          <Route path="/" element={<ClosetScreen />} />
          <Route path="/items/new" element={<ItemFormScreen />} />
          <Route path="/items/bulk" element={<BulkAddScreen />} />
          <Route path="/items/review" element={<ReviewScreen />} />
          <Route path="/items/:id" element={<ItemDetailScreen />} />
          <Route path="/items/:id/edit" element={<EditItemRoute />} />
          <Route path="/log" element={<LogScreen />} />
          <Route path="/log/:outfitId" element={<LogScreen key="edit" />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
        </Routes>
      </main>
      <UpdateBanner />
      <TabBar />
    </HashRouter>
  )
}

/** A fresh form per item, so stepping through reviews never carries one item's state into the next. */
function EditItemRoute() {
  const { id } = useParams()
  return <ItemFormScreen key={`edit-${id}`} />
}
