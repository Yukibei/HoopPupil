package hoop.ballshow.common.utils.http;

import javax.servlet.http.HttpServletRequest;
import hoop.ballshow.common.utils.ServletUtils;
import hoop.ballshow.common.utils.StringUtils;

public final class ClientPlatformUtils
{
    public static final String CLIENT_HEADER_NAME = "X-Ballshow-Client";

    public static final String APP_PLUS_CLIENT = "app-plus";

    private ClientPlatformUtils()
    {
    }

    public static boolean isAppPlusClient()
    {
        try
        {
            return isAppPlusClient(ServletUtils.getRequest());
        }
        catch (Exception ignored)
        {
            return false;
        }
    }

    public static boolean isAppPlusClient(HttpServletRequest request)
    {
        if (request == null)
        {
            return false;
        }
        return StringUtils.equalsIgnoreCase(APP_PLUS_CLIENT, request.getHeader(CLIENT_HEADER_NAME));
    }
}
