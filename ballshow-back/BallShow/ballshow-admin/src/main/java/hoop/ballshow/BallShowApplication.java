package hoop.ballshow;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * 球秀管理系统启动程序
 *
 * @author ballshow
 */
@EnableScheduling
@SpringBootApplication(exclude = { DataSourceAutoConfiguration.class })
public class BallShowApplication
{
    public static void
    main(String[] args)
    {
        SpringApplication.run(BallShowApplication.class, args);
        System.out.println("\n" +
                "                       ..ee$$$$$$$ee..                     \n" +
                "                   .e$*\"\"      $      \"\"*$e.               \n" +
                "                 z$\"  *.       $       .*  \"$c             \n" +
                "               z$\"     *.      $      .*     \"$c           \n" +
                "             d$\"        *.     $     .*        \"$b         \n" +
                "            $\"           *     $     *           \"$        \n" +
                "           d%            'b    $    d'            %b       \n" +
                "          .$              *    $    *              $.      \n" +
                "          4L             'F    $    J'             J$      \n" +
                "          $$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$      \n" +
                "          4F             J'    $    'L             4P      \n" +
                "          ^$              *    $    *              $%      \n" +
                "           3L            d'    $    'b            JP       \n" +
                "            *c           *     $     *           z*        \n" +
                "             \"$b        .*     $     *.        d$\"        \n" +
                "               \"$c     .*      $      *.     z$\"          \n" +
                "                 \"$c  .*       $       *.  z$\"            \n" +
                "                   \"*$e..      $      ..e$*\"              \n" +
                "                       \"\"*$$$$$$$*\"\"                     \n" +
                "\n" +
                "    ============================================\n" +
                "       BallShow  球秀启动成功！  永不宕机  永无BUG\n" +
                "    ============================================\n");
    }
}
