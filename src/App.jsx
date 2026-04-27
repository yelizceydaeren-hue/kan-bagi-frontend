import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./Login";
import Dashboard from "./Dashboard";
import DonorList from "./DonorList";
import RequestList from "./RequestList";
import Donors from "./Donor";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/donors" element={<DonorList />} />
                <Route path="/requests" element={<RequestList />} />
                <Route path="/donor" element={<Donors />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
