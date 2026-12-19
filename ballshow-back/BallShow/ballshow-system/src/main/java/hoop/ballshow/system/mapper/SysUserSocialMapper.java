package hoop.ballshow.system.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.system.domain.SysUserSocial;

/**
 * 用户第三方登录绑定 数据层
 */
public interface SysUserSocialMapper
{
    SysUserSocial selectByProviderAndUserId(@Param("provider") String provider, @Param("providerUserId") String providerUserId);

    List<SysUserSocial> selectListByUserId(@Param("userId") Long userId);

    int insertSysUserSocial(SysUserSocial userSocial);

    int updateSysUserSocial(SysUserSocial userSocial);
}

