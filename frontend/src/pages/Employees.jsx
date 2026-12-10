import EntityPage from '../components/common/EntityPage'
import { pageConfig } from '../data/pageConfig'
export default function Employees() { return <EntityPage collection="employees" config={pageConfig.employees} /> }
