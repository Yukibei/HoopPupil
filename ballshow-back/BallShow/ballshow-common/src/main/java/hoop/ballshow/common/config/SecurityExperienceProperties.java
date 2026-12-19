package hoop.ballshow.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * 体验环境权限开关。
 */
@Component
public class SecurityExperienceProperties
{
    @Value("${ballshow.security.experience-super-admin:false}")
    private boolean experienceSuperAdmin;

    @Value("${ballshow.security.local-permission-bypass:false}")
    private boolean localPermissionBypass;

    public boolean isSuperAdminExperienceEnabled()
    {
        return experienceSuperAdmin || localPermissionBypass;
    }
}
