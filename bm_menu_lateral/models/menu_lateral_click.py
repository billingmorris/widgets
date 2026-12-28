from odoo import api, fields, models
from odoo.tools import SQL


class MenuLateralClick(models.Model):
    _name = 'menu.lateral.click'
    _description = 'Clics de menú por usuario'
    _order = 'cantidad desc, id'
    _rec_name = 'menu_id'
    _log_access = False

    user_id = fields.Many2one('res.users', string='Usuario', required=True, ondelete='cascade')
    menu_id = fields.Many2one('ir.ui.menu', string='Menú', required=True, index=True, ondelete='cascade')
    cantidad = fields.Integer(string='Clics', required=True, default=0)

    _usuario_menu_unico = models.Constraint(
        'UNIQUE(user_id, menu_id)',
        'Solo puede existir un contador por usuario y menú.',
    )

    @api.model
    def _get_clics_usuario(self):
        """Devuelve ``{menu_id: cantidad}`` del usuario actual."""
        registros = self.sudo().search_fetch([('user_id', '=', self.env.uid)], ['menu_id', 'cantidad'])
        return {registro.menu_id.id: registro.cantidad for registro in registros}

    @api.model
    def registrar_clic(self, menu_id):
        """Suma un clic al menú indicado para el usuario actual.

        Siempre usa el usuario de la sesión y solo acepta menús visibles para él.
        El upsert es atómico: varias pestañas pueden registrar clics a la vez.
        """
        if (
            not isinstance(menu_id, int)
            or not self.env.user._is_internal()
            or menu_id not in self.env['ir.ui.menu']._visible_menu_ids(debug=True)
        ):
            return False
        self.env.cr.execute(SQL(
            """
            INSERT INTO menu_lateral_click (user_id, menu_id, cantidad)
                 VALUES (%s, %s, 1)
            ON CONFLICT (user_id, menu_id)
              DO UPDATE SET cantidad = menu_lateral_click.cantidad + 1
            """,
            self.env.uid, menu_id,
        ))
        self.invalidate_model(['cantidad'])
        return True
