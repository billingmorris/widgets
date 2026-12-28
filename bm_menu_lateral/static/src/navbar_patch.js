import { useService } from "@web/core/utils/hooks";
import { patch } from "@web/core/utils/patch";
import { NavBar } from "@web/webclient/navbar/navbar";
import { MenuLateral } from "./menu_lateral";

patch(NavBar, {
    components: { ...NavBar.components, MenuLateral },
});

patch(NavBar.prototype, {
    setup() {
        super.setup();
        this.menuLateral = useService("menu_lateral");
    },

    // Cuenta los clics del menú lateral y también los de la barra superior.
    onNavBarDropdownItemSelection(menu) {
        this.menuLateral.registrar(menu);
        return super.onNavBarDropdownItemSelection(menu);
    },
});
