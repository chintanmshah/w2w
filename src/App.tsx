import { HashRouter, Route, Routes } from 'react-router'
import { InstallBanner } from './components/InstallBanner'
import { TabBar } from './components/TabBar'
import { UpdateBanner } from './components/UpdateBanner'
import { ClosetScreen } from './screens/ClosetScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { LogScreen } from './screens/LogScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { ItemDetailScreen } from './screens/ItemDetailScreen'
import { ItemFormScreen } from './screens/ItemFormScreen'

export default function App() {
  return (
    <HashRouter>
      <main className="app">
        <InstallBanner />
        <Routes>
          <Route path="/" element={<ClosetScreen />} />
          <Route path="/items/new" element={<ItemFormScreen />} />
          <Route path="/items/:id" element={<ItemDetailScreen />} />
          <Route path="/items/:id/edit" element={<ItemFormScreen key="edit" />} />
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
