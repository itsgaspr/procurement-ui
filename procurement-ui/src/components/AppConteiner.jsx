import MainContent from "./mainContent";
import SideBar from "./SideBar";

export default function AppConteiner(){
    return(
        <div className="conteiner">
        <SideBar/>
        <MainContent/>
        </div>
        
    )
}