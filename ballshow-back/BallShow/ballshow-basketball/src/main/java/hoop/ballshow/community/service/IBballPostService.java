package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.BballFileRecord;
import hoop.ballshow.community.domain.BballPost;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface IBballPostService
{
    BballPost selectBballPostByPostId(Long postId);

    List<BballPost> selectBballPostList(BballPost bballPost);

    BballFileRecord uploadAttachment(MultipartFile file);

    int insertBballPost(BballPost bballPost);

    int updateBballPost(BballPost bballPost);

    int deleteBballPostByPostIds(Long[] postIds);

    int deleteBballPostByPostId(Long postId);

    BballPost ensurePlayerDiscussionPost(String gameId, Long playerId, String playerName);
}
