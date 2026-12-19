package hoop.ballshow.framework.web.service;

import java.util.Collections;
import hoop.ballshow.common.config.SecurityExperienceProperties;
import hoop.ballshow.common.constant.Constants;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.system.service.ISysMenuService;
import hoop.ballshow.system.service.ISysRoleService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SysPermissionServiceTest
{
    @Mock
    private ISysRoleService roleService;

    @Mock
    private ISysMenuService menuService;

    @InjectMocks
    private SysPermissionService permissionService;

    @Test
    void shouldReturnSuperAdminRoleAndAllPermissionWhenExperienceEnabled()
    {
        configureSuperAdminExperience(true);
        SysUser user = new SysUser();
        user.setUserId(200L);

        assertEquals(Collections.singleton(Constants.SUPER_ADMIN), permissionService.getRolePermission(user));
        assertEquals(Collections.singleton(Constants.ALL_PERMISSION), permissionService.getMenuPermission(user));
        verify(roleService, never()).selectRolePermissionByUserId(200L);
        verify(menuService, never()).selectMenuPermsByUserId(200L);
    }

    private void configureSuperAdminExperience(boolean enabled)
    {
        SecurityExperienceProperties properties = new SecurityExperienceProperties();
        ReflectionTestUtils.setField(properties, "experienceSuperAdmin", enabled);
        ReflectionTestUtils.setField(properties, "localPermissionBypass", false);
        ReflectionTestUtils.setField(permissionService, "securityExperienceProperties", properties);
    }
}
