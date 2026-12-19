package hoop.ballshow.framework.web.service;

import java.util.Collections;
import java.util.Set;
import hoop.ballshow.common.config.SecurityExperienceProperties;
import hoop.ballshow.common.core.domain.entity.SysRole;
import hoop.ballshow.common.core.domain.entity.SysUser;
import hoop.ballshow.common.core.domain.model.LoginUser;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PermissionServiceTest
{
    private final PermissionService permissionService = new PermissionService();
    private final SecurityExperienceProperties securityExperienceProperties = new SecurityExperienceProperties();

    @AfterEach
    void tearDown()
    {
        SecurityContextHolder.clearContext();
    }

    @Test
    void shouldRejectWhenBypassDisabledAndUserHasNoPermission()
    {
        configureSuperAdminExperience(false);
        mockLoginUser(Collections.<String>emptySet(), Collections.singletonList(createRole("tester")));

        assertFalse(permissionService.hasPermi("community:chat:list"));
        assertFalse(permissionService.hasAnyPermi("community:chat:list,community:chat:send"));
        assertFalse(permissionService.hasRole("admin"));
        assertFalse(permissionService.hasAnyRoles("admin,operator"));
    }

    @Test
    void shouldAllowPermissionAndRoleChecksWhenBypassEnabled()
    {
        configureSuperAdminExperience(true);
        mockLoginUser(Collections.<String>emptySet(), Collections.singletonList(createRole("tester")));

        assertTrue(permissionService.hasPermi("community:chat:list"));
        assertTrue(permissionService.hasAnyPermi("community:chat:list,community:chat:send"));
        assertTrue(permissionService.hasRole("admin"));
        assertTrue(permissionService.hasAnyRoles("admin,operator"));
    }

    private void mockLoginUser(Set<String> permissions, java.util.List<SysRole> roles)
    {
        SysUser user = new SysUser();
        user.setUserId(200L);
        user.setDeptId(1L);
        user.setUserName("tester");
        user.setNickName("tester");
        user.setPassword("Password123");
        user.setRoles(roles);

        LoginUser loginUser = new LoginUser(200L, 1L, user, permissions);
        UsernamePasswordAuthenticationToken authentication =
            new UsernamePasswordAuthenticationToken(loginUser, null, Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private SysRole createRole(String roleKey)
    {
        SysRole role = new SysRole();
        role.setRoleKey(roleKey);
        return role;
    }

    private void configureSuperAdminExperience(boolean enabled)
    {
        ReflectionTestUtils.setField(securityExperienceProperties, "experienceSuperAdmin", enabled);
        ReflectionTestUtils.setField(securityExperienceProperties, "localPermissionBypass", false);
        ReflectionTestUtils.setField(permissionService, "securityExperienceProperties", securityExperienceProperties);
    }
}
