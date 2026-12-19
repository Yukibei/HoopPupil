package hoop.ballshow;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * 球秀管理系统 web容器中进行部署
 *
 * @author ballshow
 */
public class BallShowServletInitializer extends SpringBootServletInitializer
{
    @Override
    protected SpringApplicationBuilder configure(SpringApplicationBuilder application)
    {
        return application.sources(BallShowApplication.class);
    }
}
