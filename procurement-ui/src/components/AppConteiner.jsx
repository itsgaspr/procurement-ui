import MainContent from "./mainContent";
import SideBar from "./SideBar";
import { useState } from "react";

export default function AppConteiner(){

    const [page, setPage] = useState("orders")

    return(
        <div className="conteiner">
        <SideBar setPage={setPage}/>
        <MainContent page={page}/>
        </div>
        
    )
} 