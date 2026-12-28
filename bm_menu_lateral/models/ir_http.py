from odoo import models


class IrHttp(models.AbstractModel):
    _inherit = 'ir.http'

    def session_info(self):
        info = super().session_info()
        user = self.env.user
        if user._is_internal():
            info['menu_lateral'] = {
                'activo': user.menu_lateral_activo,
                'ordenar': user.menu_lateral_ordenar,
                'clics': self.env['menu.lateral.click']._get_clics_usuario(),
            }
        return info
