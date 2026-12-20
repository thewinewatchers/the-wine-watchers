import { showEs } from "@/lib/seoTww";
import {notFound} from 'next/navigation'
export const metadata={title:'Catálogo | The Wine Watchers',openGraph:null,robots:{index:false,follow:false}}
export default function Layout({children}){
 if(!showEs)notFound()
 return <div lang="es">{children}</div>
}
