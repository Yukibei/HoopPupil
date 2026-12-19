package hoop.ballshow.training.util;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;

/**
 * 训练连续天数计算工具
 *
 * 抽取自 RecordServiceImpl / AchievementServiceImpl 中的重复逻辑，
 * 统一连续天数计算口径。
 *
 * @author ballshow
 * @date 2026-04-03
 */
public class TrainingStreakCalculator
{
    private TrainingStreakCalculator() {}

    /**
     * 计算当前连续训练天数（从今天/昨天往前数）
     *
     * @param dates 按日期降序排列的日期字符串列表 (yyyy-MM-dd)
     * @return 连续天数
     */
    public static int calcCurrentStreak(List<String> dates)
    {
        if (dates == null || dates.isEmpty())
        {
            return 0;
        }

        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd");
        Calendar today = truncateToDay(Calendar.getInstance());

        int streak = 0;
        Calendar expected;

        try
        {
            Date firstDate = sdf.parse(dates.get(0));
            Calendar firstCal = truncateToDay(toCalendar(firstDate));

            long diffDays = (today.getTimeInMillis() - firstCal.getTimeInMillis()) / (24 * 60 * 60 * 1000);
            if (diffDays > 1)
            {
                return 0;
            }
            expected = firstCal;
        }
        catch (ParseException e)
        {
            return 0;
        }

        for (String dateStr : dates)
        {
            try
            {
                Date d = sdf.parse(dateStr);
                Calendar cal = truncateToDay(toCalendar(d));

                if (cal.equals(expected))
                {
                    streak++;
                    expected.add(Calendar.DAY_OF_MONTH, -1);
                }
                else if (cal.before(expected))
                {
                    break;
                }
            }
            catch (ParseException e)
            {
                break;
            }
        }
        return streak;
    }

    /**
     * 计算最长连续训练天数
     *
     * @param dates 按日期降序排列的日期字符串列表 (yyyy-MM-dd)
     * @return 最长连续天数
     */
    public static int calcLongestStreak(List<String> dates)
    {
        if (dates == null || dates.isEmpty())
        {
            return 0;
        }

        SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd");
        int longest = 1;
        int current = 1;

        for (int i = 1; i < dates.size(); i++)
        {
            try
            {
                Date prev = sdf.parse(dates.get(i - 1));
                Date curr = sdf.parse(dates.get(i));
                long diff = (prev.getTime() - curr.getTime()) / (24 * 60 * 60 * 1000);

                if (diff == 1)
                {
                    current++;
                    if (current > longest)
                    {
                        longest = current;
                    }
                }
                else
                {
                    current = 1;
                }
            }
            catch (ParseException e)
            {
                current = 1;
            }
        }
        return longest;
    }

    private static Calendar truncateToDay(Calendar cal)
    {
        cal.set(Calendar.HOUR_OF_DAY, 0);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        return cal;
    }

    private static Calendar toCalendar(Date date)
    {
        Calendar cal = Calendar.getInstance();
        cal.setTime(date);
        return cal;
    }
}
