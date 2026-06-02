import AddQuotation from "../pages/AddQuotation";
import CompareQuotation from "../pages/CompareQoutations";
import ListOrders from "../pages/ListOrders";
import NewOrder from "../pages/NewOrder";
import DasboardAndAlerts from "../pages/DashboardAlerts";

export default function MainContent({ page }) {
    return (
        <div className="main-content">
            {page === "new-order" && <NewOrder />}
            {page === "add-quotation" && <AddQuotation />}
            {page === "compare-quotation" && <CompareQuotation />}
            {page === "list-orders" && <ListOrders />}
            {page === "alerts-dashb" && <AddQuotation />}
            {page === "warehouse" && <DasboardAndAlerts/>}

        </div>
    );
}