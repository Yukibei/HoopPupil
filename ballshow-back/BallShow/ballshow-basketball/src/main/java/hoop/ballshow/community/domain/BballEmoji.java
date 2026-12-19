package hoop.ballshow.community.domain;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import org.apache.commons.lang3.builder.ToStringBuilder;
import org.apache.commons.lang3.builder.ToStringStyle;

/**
 * 表情包对象 bball_emoji
 *
 * @author yuki
 * @date 2026-03-14
 */
public class BballEmoji implements Serializable
{
    private static final long serialVersionUID = 1L;

    private Long id;
    private String category;
    private String name;
    private String url;
    private Integer sort;
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;

    public void setId(Long id) { this.id = id; }
    public Long getId() { return id; }
    public void setCategory(String category) { this.category = category; }
    public String getCategory() { return category; }
    public void setName(String name) { this.name = name; }
    public String getName() { return name; }
    public void setUrl(String url) { this.url = url; }
    public String getUrl() { return url; }
    public void setSort(Integer sort) { this.sort = sort; }
    public Integer getSort() { return sort; }
    public void setCreateTime(Date createTime) { this.createTime = createTime; }
    public Date getCreateTime() { return createTime; }

    @Override
    public String toString() {
        return new ToStringBuilder(this, ToStringStyle.MULTI_LINE_STYLE)
                .append("id", getId())
                .append("category", getCategory())
                .append("name", getName())
                .append("url", getUrl())
                .append("sort", getSort())
                .append("createTime", getCreateTime())
                .toString();
    }
}
