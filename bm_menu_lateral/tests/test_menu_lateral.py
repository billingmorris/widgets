from odoo.exceptions import AccessError
from odoo.tests import TransactionCase, new_test_user, tagged


@tagged('post_install', '-at_install')
class TestMenuLateral(TransactionCase):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.ana = new_test_user(cls.env, login='ana_menu', groups='base.group_user')
        cls.luis = new_test_user(cls.env, login='luis_menu', groups='base.group_user')
        cls.portal = new_test_user(cls.env, login='portal_menu', groups='base.group_portal')
        accion = cls.env['ir.actions.act_window'].create({'name': 'Usuarios', 'res_model': 'res.partner'})
        Menu = cls.env['ir.ui.menu']
        ref_accion = f'ir.actions.act_window,{accion.id}'
        cls.menu = Menu.create({'name': 'Menú visible', 'action': ref_accion})
        cls.menu_admin = Menu.create({
            'name': 'Menú restringido',
            'action': ref_accion,
            'group_ids': [(4, cls.env.ref('base.group_system').id)],
        })
        cls.Click = cls.env['menu.lateral.click']

    def test_contador_por_usuario(self):
        for _i in range(3):
            self.assertTrue(self.Click.with_user(self.ana).registrar_clic(self.menu.id))
        self.Click.with_user(self.luis).registrar_clic(self.menu.id)
        self.assertEqual(self.Click.with_user(self.ana)._get_clics_usuario(), {self.menu.id: 3})
        self.assertEqual(self.Click.with_user(self.luis)._get_clics_usuario(), {self.menu.id: 1})

    def test_rechaza_menus_no_validos(self):
        ana = self.Click.with_user(self.ana)
        self.assertFalse(ana.registrar_clic(self.menu_admin.id))
        self.assertFalse(ana.registrar_clic(-1))
        self.assertFalse(ana.registrar_clic([self.menu.id]))
        self.assertFalse(self.Click.with_user(self.portal).registrar_clic(self.menu.id))
        self.assertFalse(ana._get_clics_usuario())

    def test_permisos(self):
        self.Click.with_user(self.luis).registrar_clic(self.menu.id)
        self.assertFalse(self.Click.with_user(self.ana).search([]))
        clic = self.Click.search([('user_id', '=', self.luis.id)])
        with self.assertRaises(AccessError):
            clic.with_user(self.luis).write({'cantidad': 99})

    def test_reiniciar_solo_los_propios(self):
        self.Click.with_user(self.ana).registrar_clic(self.menu.id)
        self.Click.with_user(self.luis).registrar_clic(self.menu.id)
        self.ana.with_user(self.ana).action_menu_lateral_reiniciar()
        self.assertFalse(self.Click.with_user(self.ana)._get_clics_usuario())
        self.assertTrue(self.Click.with_user(self.luis)._get_clics_usuario())

    def test_preferencias_editables_por_el_usuario(self):
        self.assertTrue(self.ana.menu_lateral_activo)
        self.ana.with_user(self.ana).write({'menu_lateral_activo': False, 'menu_lateral_ordenar': False})
        self.assertFalse(self.ana.menu_lateral_activo)

    def test_borrar_menu_borra_contadores(self):
        self.Click.with_user(self.ana).registrar_clic(self.menu.id)
        self.menu.unlink()
        self.assertFalse(self.Click.with_user(self.ana)._get_clics_usuario())
