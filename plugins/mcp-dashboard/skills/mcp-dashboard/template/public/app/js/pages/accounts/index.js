import { accountList } from "./list.js";
import { accountPage } from "./one.js";

/** #/accounts and #/accounts/<id> */
export const accounts = (route) => (route.id ? accountPage(route) : accountList(route));
